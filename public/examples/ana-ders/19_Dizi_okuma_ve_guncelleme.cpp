#include <iostream>
using namespace std;

int main()
{
    int notlar[5];
    for (int i = 0; i < 5; i++)
    {
        cin >> notlar[i];
    }
    notlar[3] = 55;
    cout << notlar[3] << endl;
    return 0;
}
