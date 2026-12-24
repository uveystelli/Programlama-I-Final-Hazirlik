#include <iostream>
using namespace std;

int main()
{
    int toplam = 0;
    int i = 1;
    for (i = 1; i <= 4; i++)
    {
        toplam = toplam + i;
    }
    cout << "Toplam: " << toplam << endl;
    cout << "Son i: " << i << endl;
    return 0;
}
