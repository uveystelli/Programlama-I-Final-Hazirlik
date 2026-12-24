#include <iostream>
using namespace std;

int main()
{
    int i = 11;
    int toplam = 0;
    do
    {
        toplam = toplam + i;
        i++;
    } while (i <= 10);
    cout << toplam << endl;
    cout << i << endl;
    return 0;
}
